// Assa a luz do dique da tela inicial em quatro camadas (céu, sol do dia, sol da tarde e lâmpadas), para a hora poder mudar ao vivo,
// e guarda malha e luz num arquivo só, já no formato da placa de vídeo.
// gcc -O3 -march=native -ffast-math -fopenmp ferramentas/mapa/luz.c -o luz -lm ; node ferramentas/lobby/luz.mjs ./luz pasta-de-trabalho jogo/dados/lobby [raios; 0 = só empacota]
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { cenario, noMapa, LUGAR, LUZ, SOL, SONDAS } from './cenario.js';
import { NAVIO } from './forma.js';
const [, , assador, tmp, saida, raios = '192'] = process.argv;
mkdirSync(tmp, { recursive: true });
mkdirSync(saida, { recursive: true });
const { partes, lampadas, halos } = cenario(),
  FIXA = {
    casco: [0.36, 0.035, 0.022],
    chao: [0.17, 0.165, 0.155],
    chao_longe: [0.17, 0.165, 0.155],
    concreto: [0.4, 0.385, 0.355],
    brilho: [0.8, 0.8, 0.8],
  };
const P = [],
  MI = [],
  UV = [],
  VI = [],
  CID = [],
  VS = [],
  mats = new Map();
const mat = (c, some = 0) => {
  const k = c.map((v) => v.toFixed(2)).join() + some;
  if (!mats.has(k)) mats.set(k, [mats.size, [...c, 0, 0, 0, 0, some]]);
  return mats.get(k)[0];
};
let base = 0,
  recorte = 0;
for (const { nome, mat: tipo, m, pivo } of partes) {
  const mapa = LUZ[nome],
    [ox, oy, oz] = pivo ?? [0, 0, 0];
  if (mapa) recorte++;
  for (let t = 0; t < m.i.length; t += 3) {
    const v = [m.i[t], m.i[t + 1], m.i[t + 2]];
    for (const i of v) P.push(m.p[3 * i] + ox, m.p[3 * i + 1] + oy, m.p[3 * i + 2] + oz);
    const f = m.c.slice(4 * v[0], 4 * v[0] + 4);
    MI.push(mat(FIXA[tipo] ?? [f[0], f[1], f[2]], tipo === 'brilho' ? 1 : 0));
    if (mapa) {
      for (const i of v) UV.push(...noMapa(nome, m, i).map((q) => q * LUZ.lado));
      VI.push(-1, -1, -1);
      CID.push(recorte);
    } else {
      UV.push(0, 0, 0, 0, 0, 0);
      VI.push(...v.map((i) => i + base));
      CID.push(0);
    }
  }
  if (!mapa) {
    for (let i = 0; i < m.total; i++)
      VS.push(m.p[3 * i] + ox, m.p[3 * i + 1] + oy, m.p[3 * i + 2] + oz, m.n[3 * i], m.n[3 * i + 1], m.n[3 * i + 2]);
    base += m.total;
  }
}
for (const p of SONDAS)
  for (const n of [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ])
    VS.push(...p, ...n);
const nT = MI.length,
  nV = VS.length / 6,
  W = LUZ.lado;
console.log(nT, 'triângulos;', nV, 'pontos;', lampadas.length, 'lâmpadas;', mats.size, 'cores');
const f32 = (a) => Buffer.from(new Float32Array(a).buffer),
  i32 = (a) => Buffer.from(new Int32Array(a).buffer),
  zero = [0, 0, 0];
const camada = (nome, { sol = SOL.dia, corSol = zero, topo = zero, lado = zero, L = [], abre = 0.02 }) => {
  writeFileSync(
    `${tmp}/${nome}.cena`,
    Buffer.concat([
      i32([nT, mats.size, nV, W, W, L.length, 0, 0]),
      f32([...sol, ...corSol, ...topo, ...lado, abre]),
      f32(P),
      i32(MI),
      f32(UV),
      i32(VI),
      i32(CID),
      f32([...mats.values()].flatMap(([, m]) => m)),
      f32(VS),
      f32(L.flatMap((l) => [...l.p, ...l.d, ...l.cor, l.tipo, l.fora ?? 0, l.alcance])),
    ]),
  );
  if (+raios) execFileSync(assador, [`${tmp}/${nome}.cena`, `${tmp}/${nome}.luz`, raios], { stdio: ['ignore', 'ignore', 'inherit'] });
  const b = readFileSync(`${tmp}/${nome}.luz`),
    f = new Float32Array(b.buffer, b.byteOffset + 16, (b.length - 16 - nV) >> 2),
    n2 = (W / 2) ** 2,
    o = [3 * n2, 3 * n2 + W * W, 3 * n2 + W * W + 3 * nV];
  return { G: f.subarray(0, o[0]), S: f.subarray(o[0], o[1]), Gv: f.subarray(o[1], o[2]), Sv: f.subarray(o[2], o[2] + nV) };
};
const C = {
  ceu: camada('ceu', { topo: [1, 1, 1], lado: [0.92, 0.92, 0.92] }),
  dia: camada('dia', { corSol: [1, 1, 1], abre: 0.012 }),
  tarde: camada('tarde', { sol: SOL.tarde, corSol: [1, 1, 1], abre: 0.02 }),
  lamp: camada('lamp', { L: lampadas }),
};
/* ---------- malha e luz por ponto, no formato da placa ---------- */
async function empacota(luz, sondas) {
  await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready]);
  // o que divide o mesmo material e não se mexe vira uma peça só: menos chamadas de desenho
  const grupos = new Map();
  let base = 0;
  for (const { nome, mat: tipo, m, pivo } of partes) {
    const classe = tipo === 'chao_longe' ? 'concreto' : tipo,
      k = pivo ? nome : classe;
    if (!grupos.has(k)) grupos.set(k, { nome: k, mat: classe, pivo, mapa: !!LUZ[nome], P: [], N: [], T: [], C: [], L: [], U: [], I: [] });
    const g = grupos.get(k),
      o = g.P.length / 3;
    for (let i = 0; i < m.total; i++) {
      g.P.push(m.p[3 * i], m.p[3 * i + 1], m.p[3 * i + 2]);
      g.N.push(m.n[3 * i], m.n[3 * i + 1], m.n[3 * i + 2]);
      // casco: um bordo em cada metade do desenho; o resto usa metros
      g.T.push(...(tipo === 'casco' ? [(m.t[2 * i] + (nome === 'casco_e' ? 1 : 0)) / 2, m.t[2 * i + 1]] : [m.t[2 * i], m.t[2 * i + 1]]));
      const c = m.c.slice(4 * i, 4 * i + 4);
      g.C.push(...c.map((q) => Math.round(255 * Math.sqrt(Math.max(0, Math.min(1, q))))));
      if (LUZ[nome]) g.U.push(...noMapa(nome, m, i));
      else g.L.push(...luz.subarray(16 * (base + i), 16 * (base + i) + 16));
    }
    if (!LUZ[nome]) base += m.total;
    for (const i of m.i) g.I.push(i + o);
  }
  const bin = [],
    pecas = [];
  let tam = 0;
  const poe = (e) => {
    const o = tam;
    bin.push(Buffer.from(e), Buffer.alloc((4 - (e.length % 4)) % 4));
    tam += e.length + ((4 - (e.length % 4)) % 4);
    return [o, e.length];
  };
  for (const g of grupos.values()) {
    let I = new Uint32Array(g.I);
    const n0 = g.P.length / 3;
    if (g.mat === 'casco') {
      // o casco tem a luz num mapa: pode perder pontos onde a curva é mansa
      const at = new Float32Array(n0 * 5);
      for (let i = 0; i < n0; i++) at.set([g.N[3 * i], g.N[3 * i + 1], g.N[3 * i + 2], g.U[2 * i] * 4, g.U[2 * i + 1] * 4], 5 * i);
      I = MeshoptSimplifier.simplifyWithAttributes(
        I,
        new Float32Array(g.P),
        3,
        at,
        5,
        [0.6, 0.6, 0.6, 0.5, 0.5],
        null,
        Math.round(I.length / 9) * 3,
        0.0012,
        ['LockBorder'],
      )[0];
    }
    const [novo, n] = MeshoptEncoder.reorderMesh(I, true, true),
      lo = [Infinity, Infinity, Infinity],
      hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < g.P.length; i++) {
      lo[i % 3] = Math.min(lo[i % 3], g.P[i]);
      hi[i % 3] = Math.max(hi[i % 3], g.P[i]);
    }
    const t = Math.max(...hi.map((v, k) => v - lo[k])),
      pos = new Uint16Array(n * 4),
      nor = new Float32Array(n * 4),
      uv = new Float32Array(n * 2),
      cor = new Uint8Array(n * 4),
      lz = new Uint8Array(n * 16),
      ul = new Uint16Array(n * 2);
    for (let i = 0; i < n0; i++) {
      const z = novo[i];
      if (z === 0xffffffff) continue;
      for (let c = 0; c < 3; c++) {
        pos[4 * z + c] = Math.round((65535 * (g.P[3 * i + c] - lo[c])) / t);
        nor[4 * z + c] = g.N[3 * i + c];
      }
      uv.set([g.T[2 * i], g.T[2 * i + 1]], 2 * z);
      cor.set(g.C.slice(4 * i, 4 * i + 4), 4 * z);
      if (g.mapa) ul.set([Math.round(65535 * g.U[2 * i]), Math.round(65535 * g.U[2 * i + 1])], 2 * z);
      else lz.set(g.L.slice(16 * i, 16 * i + 16), 16 * z);
    }
    const u8 = (a) => new Uint8Array(a.buffer, a.byteOffset, a.byteLength),
      cod = (a, s) => poe(MeshoptEncoder.encodeVertexBuffer(u8(a), n, s));
    pecas.push({
      nome: g.nome,
      mat: g.mat,
      pivo: g.pivo,
      n,
      i: I.length,
      lo: lo.map((v) => +v.toFixed(5)),
      t: +t.toFixed(5),
      p: cod(pos, 8),
      nn: poe(MeshoptEncoder.encodeVertexBuffer(MeshoptEncoder.encodeFilterOct(nor, n, 8, 14), n, 8)),
      uv: poe(MeshoptEncoder.encodeVertexBuffer(MeshoptEncoder.encodeFilterExp(uv, n, 8, g.mat === 'casco' ? 16 : 14), n, 8)),
      c: g.mat === 'casco' || g.mat === 'chao' ? undefined : cod(cor, 4),
      ...(g.mapa ? { ul: cod(ul, 4) } : { l: cod(lz, 16) }),
      ix: poe(MeshoptEncoder.encodeIndexBuffer(u8(n < 65535 ? Uint16Array.from(I) : I), I.length, n < 65535 ? 2 : 4)),
    });
  }
  const arr = (p) => p.map((v) => +v.toFixed(3));
  writeFileSync(`${saida}/cena.bin`, Buffer.concat(bin));
  writeFileSync(
    `${saida}/cena.json`,
    JSON.stringify({
      pecas,
      sondas,
      sol: SOL,
      lugar: LUGAR,
      navio: NAVIO,
      halos: halos.map((h) => ({ ...h, p: arr(h.p), d: h.d && arr(h.d) })),
      lampadas: lampadas.filter((l) => l.tipo === 3 && l.p[2] > -30).map((l) => ({ p: arr(l.p), d: arr(l.d), cor: l.cor, a: l.alcance })),
    }),
  );
  console.log(pecas.map((p) => `${p.nome} ${p.i / 3}`).join(', '), `\n${pecas.length} peças, ${(tam / 1024).toFixed(0)} KB`);
}

/* ---------- guarda: a mesma conta do jogo ao contrário (abreLuz) ---------- */
const fecha = (c) => Math.max(0, Math.min(255, Math.round(255 * Math.sqrt((1.004 * Math.max(0, c)) / (1 + Math.max(0, c)))))),
  ordem = ['ceu', 'dia', 'tarde', 'lamp'];
{
  // vértices: céu, dia, tarde, lâmpadas (r, g, b), sol visível de dia e de tarde
  const v = new Uint8Array(nV * 16);
  for (let i = 0; i < nV; i++) {
    ordem.forEach((k, q) => {
      for (let c = 0; c < 3; c++) v[16 * i + 3 * q + c] = fecha(C[k].Gv[3 * i + c]);
    });
    v[16 * i + 12] = Math.round(255 * C.dia.Sv[i]);
    v[16 * i + 13] = Math.round(255 * C.tarde.Sv[i]);
  }
  const ns = 6 * SONDAS.length,
    D = (b) => {
      const q = (b / 255) ** 2;
      return +(q / (1.004 - q)).toFixed(4);
    },
    sondas = SONDAS.map((_, k) =>
      Array.from({ length: 6 }, (_, f) =>
        Array.from(v.subarray(16 * (nV - ns + 6 * k + f), 16 * (nV - ns + 6 * k + f) + 14), (b, c) =>
          c < 12 ? D(b) : +(b / 255).toFixed(2),
        ),
      ),
    );
  await empacota(v, sondas);
}
{
  // mapa: em cima, o sol visível (r dia, g tarde); embaixo, as quatro camadas com metade do tamanho
  const w = 1024,
    h = 2048,
    px = Buffer.alloc(w * h * 3);
  for (let y = 0; y < 1024; y++)
    for (let x = 0; x < 1024; x++) {
      const a = 2 * y * W + 2 * x,
        o = 3 * (y * w + x);
      ['dia', 'tarde'].forEach((k, c) => {
        const S = C[k].S;
        px[o + c] = Math.round((255 * (S[a] + S[a + 1] + S[a + W] + S[a + W + 1])) / 4);
      });
      px[o + 2] = (px[o] + px[o + 1]) >> 1;
    }
  ordem.forEach((k, q) => {
    const G = C[k].G,
      n = W / 2;
    for (let y = 0; y < 512; y++)
      for (let x = 0; x < 512; x++)
        for (let c = 0; c < 3; c++) {
          const a = 3 * (2 * y * n + 2 * x) + c,
            m = (G[a] + G[a + 3] + G[a + 3 * n] + G[a + 3 * n + 3]) / 4;
          px[3 * ((1024 + 512 * (q >> 1) + y) * w + 512 * (q & 1) + x) + c] = fecha(m);
        }
  });
  writeFileSync(`${tmp}/luz.ppm`, Buffer.concat([Buffer.from(`P6\n${w} ${h}\n255\n`), px]));
  console.log('mapa de luz em', `${tmp}/luz.ppm`);
}
