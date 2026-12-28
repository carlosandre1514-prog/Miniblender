// Deixa o mapa leve de desenhar, sem mexer no arquivo dele: para cada bloco, duas malhas mais simples que usam os mesmos vértices,
// e para cada lugar da arena, a lista do que dá para enxergar dali (o resto nem é enviado para a placa de vídeo).
// node ferramentas/mapa/leve.mjs jogo/dados pasta-de-trabalho [raios]      precisa de visto (gcc -O3 -fopenmp visto.c -lm)
// Saída: jogo/dados/mapa-leve.bin = [u32 tamanho do JSON][JSON][índices comprimidos][conjuntos de blocos]
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { MeshoptDecoder } from 'meshoptimizer/decoder';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
const [, , D, W, RAIOS = '900'] = process.argv;
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const J = JSON.parse(readFileSync(D + '/mapa.json')),
  bin = readFileSync(D + '/mapa.bin'),
  tira = ([o, n]) => new Uint8Array(bin.buffer, bin.byteOffset + o, n);
const t0 = Date.now(),
  diz = (t) => console.log(((Date.now() - t0) / 1000).toFixed(1) + ' s ', t);

/** [parte dos triângulos que fica, quanto a forma pode sair do lugar em metros, quanto pesam relevo e desenho] */
const NIVEL = [
  [0.4, 0.02, 1],
  [0.1, 0.09, 0.35],
];
const fora = [],
  B = [];
let tam = 0;
const guarda = (u) => {
  const o = tam;
  fora.push(Buffer.from(u.buffer, u.byteOffset, u.byteLength));
  tam += u.byteLength;
  const f = (4 - (tam % 4)) % 4;
  if (f) fora.push(Buffer.alloc(f));
  tam += f;
  return [o, u.byteLength];
};
const tris = [],
  dono = [],
  soma = [0, 0, 0];
J.blocos.forEach((b, k) => {
  const le = (i, s, f) => {
      const o = new Uint8Array(b.n * s);
      MeshoptDecoder.decodeVertexBuffer(o, b.n, s, tira(b.b[i]), f);
      return o.buffer;
    },
    ix = new Uint8Array(b.i * 4);
  MeshoptDecoder.decodeIndexBuffer(ix, b.i, 4, tira(b.b[5]));
  const I = new Uint32Array(ix.buffer),
    q = new Uint16Array(le(0, 8)),
    nn = new Int8Array(le(1, 4)),
    uv = new Float32Array(le(2, 8, 'EXPONENTIAL')),
    ul = new Uint16Array(le(3, 4)),
    lz = new Uint8Array(le(4, 4)),
    P = new Float32Array(b.n * 3);
  for (let i = 0; i < b.n; i++) for (let e = 0; e < 3; e++) P[3 * i + e] = (q[4 * i + e] / 65535) * b.t + b.lo[e];
  // quantas voltas o desenho dá por metro: o erro do desenho vira distância
  const at = new Float32Array(b.n * 10);
  for (let i = 0; i < b.n; i++) {
    for (let e = 0; e < 3; e++) at[10 * i + e] = nn[4 * i + e] / 127;
    at[10 * i + 3] = uv[2 * i];
    at[10 * i + 4] = uv[2 * i + 1];
    at[10 * i + 5] = (ul[2 * i] / 65535) * 40;
    at[10 * i + 6] = (ul[2 * i + 1] / 65535) * 40;
    for (let e = 0; e < 3; e++) at[10 * i + 7 + e] = lz[4 * i + e] / 255;
  }
  const l = [];
  let antes = I;
  for (const [parte, erro, peso] of NIVEL) {
    const alvo = Math.max(36, Math.round((I.length * parte) / 3) * 3);
    let S = antes;
    if (I.length > 240) {
      const w = [0.06, 0.06, 0.06, 0.05, 0.05, 0.05, 0.05, 0.12, 0.12, 0.12].map((v) => v * peso);
      S = MeshoptSimplifier.simplifyWithAttributes(antes, P, 3, at, 10, w, null, alvo, erro, ['LockBorder', 'ErrorAbsolute', 'Prune'])[0];
    }
    if (S.length > antes.length * 0.9) {
      l.push(null); // não valeu: usa a de antes
      continue;
    }
    // ordem boa para a placa reaproveitar vértices
    const [novo] = [MeshoptEncoder.reorderMesh(Uint32Array.from(S), true, false)];
    void novo;
    const c = MeshoptEncoder.encodeIndexBuffer(new Uint8Array(S.buffer, S.byteOffset, S.byteLength), S.length, 4);
    l.push([S.length, ...guarda(c)]);
    antes = S;
  }
  B.push(l);
  soma[0] += I.length / 3;
  soma[1] += (l[0]?.[0] ?? I.length) / 3;
  soma[2] += (l[1]?.[0] ?? l[0]?.[0] ?? I.length) / 3;
  for (let i = 0; i < I.length; i++) tris.push(P[3 * I[i]], P[3 * I[i] + 1], P[3 * I[i] + 2]);
  for (let i = 0; i < I.length / 3; i++) dono.push(k);
});
diz(`triângulos: ${soma.map(Math.round).join(' → ')}`);

// ---- o que se enxerga de cada célula
const lado = 2,
  x0 = -39,
  z0 = -32,
  nx = 39,
  nz = 32,
  ys = [
    [0.25, 2.3],
    [2.3, 4.6],
    [4.6, 8.4],
  ],
  cel = [];
for (const [a, c] of ys)
  for (let z = 0; z < nz; z++)
    for (let x = 0; x < nx; x++) cel.push(x0 + x * lado, a, z0 + z * lado, x0 + (x + 1) * lado, c, z0 + (z + 1) * lado);
const nB = J.blocos.length,
  nT = dono.length,
  nC = cel.length / 6;
// só o que é maciço esconde: vidro, folha, grade e mancha deixam ver
const tapa = Uint8Array.from(J.blocos, (b) => +(J.materiais[b.m].modo === 'OPAQUE'));
writeFileSync(
  W + '/visto-entra.bin',
  Buffer.concat(
    [Int32Array.of(nT, nB, nC), Float32Array.from(tris), Int32Array.from(dono), tapa, Float32Array.from(cel)].map((a) =>
      Buffer.from(a.buffer, a.byteOffset, a.byteLength),
    ),
  ),
);
execFileSync(W + '/visto', [W + '/visto-entra.bin', W + '/visto-sai.bin', RAIOS], { stdio: 'inherit' });
const S = new Uint8Array(readFileSync(W + '/visto-sai.bin')),
  L = (nB + 7) >> 3,
  F = new Uint8Array(S.length);
// quem está na beira da célula enxerga também o que se vê da vizinha
for (let c = 0; c < nC; c++) {
  const y = Math.floor(c / (nx * nz)),
    z = Math.floor(c / nx) % nz,
    x = c % nx;
  for (const [dx, dz] of [
    [0, 0],
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    const a = x + dx,
      b = z + dz;
    if (a < 0 || b < 0 || a >= nx || b >= nz) continue;
    const v = (y * nz + b) * nx + a;
    for (let i = 0; i < L; i++) F[c * L + i] |= S[v * L + i];
  }
}
// células iguais dividem o mesmo conjunto
const junto = new Map(),
  qual = new Uint16Array(nC),
  unicos = [];
let media = 0;
for (let c = 0; c < nC; c++) {
  const f = F.subarray(c * L, c * L + L),
    k = Buffer.from(f).toString('latin1');
  if (!junto.has(k)) {
    junto.set(k, unicos.length);
    unicos.push(Buffer.from(f));
  }
  qual[c] = junto.get(k);
  for (const v of f) for (let q = v; q; q &= q - 1) media++;
}
diz(`${nC} células, ${unicos.length} conjuntos diferentes, em média ${Math.round(media / nC)} de ${nB} blocos`);
const olho = { x0, z0, nx, nz, lado, ys: ys.map((y) => y[1]), qual: guarda(new Uint8Array(qual.buffer)), sets: guarda(Buffer.concat(unicos)), passo: L };
let cab = Buffer.from(JSON.stringify({ blocos: B, olho }));
cab = Buffer.concat([cab, Buffer.alloc((4 - (cab.length % 4)) % 4, 32)]);
const n = Buffer.alloc(4);
n.writeUInt32LE(cab.length);
const tudo = Buffer.concat([n, cab, ...fora]);
writeFileSync(D + '/mapa-leve.bin', tudo);
diz(`mapa-leve.bin ${(tudo.length / 1048576).toFixed(2)} MB`);
