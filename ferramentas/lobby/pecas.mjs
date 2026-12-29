// Diz a que peça da roupa pertence cada vértice do operador (capacete, visão noturna, óculos, colete, mochila, luva...),
// para a tela inicial pintar, esconder e trocar peça por peça. A malha já vem em pedaços soltos: cada pedaço ganha uma peça pelo lugar e pelo osso.
// node ferramentas/lobby/pecas.mjs   →  jogo/dados/pecas.bin
import { readFileSync, writeFileSync } from 'node:fs';
import { MeshoptDecoder } from 'meshoptimizer/decoder';
await MeshoptDecoder.ready;
/** a ordem é a mesma de PECAS em jogo/visual.js */
const PECAS = [
  'rosto',
  'capacete',
  'visao',
  'oculos',
  'fone',
  'gola',
  'colete',
  'mochila',
  'cinto',
  'joelheira',
  'camisa',
  'luva',
  'calca',
  'bota',
  'emblema',
  'coldre',
];
const T = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array, 5120: Int8Array, 5122: Int16Array },
  C = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

export function abre(arquivo) {
  const b = readFileSync(arquivo),
    n = b.readUInt32LE(12),
    J = JSON.parse(b.subarray(20, 20 + n)),
    bin = b.subarray(28 + n),
    V = new Map();
  const vista = (i) => {
    if (V.has(i)) return V.get(i);
    const v = J.bufferViews[i],
      e = v.extensions?.EXT_meshopt_compression;
    let r;
    if (e) {
      r = new Uint8Array(e.count * e.byteStride);
      MeshoptDecoder.decodeGltfBuffer(
        r,
        e.count,
        e.byteStride,
        bin.subarray(e.byteOffset ?? 0, (e.byteOffset ?? 0) + e.byteLength),
        e.mode,
        e.filter,
      );
    } else r = new Uint8Array(bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength));
    V.set(i, r);
    return r;
  };
  const le = (i) => {
    const a = J.accessors[i],
      A = T[a.componentType],
      c = C[a.type],
      u = vista(a.bufferView),
      v = J.bufferViews[a.bufferView],
      s = v.extensions?.EXT_meshopt_compression?.byteStride ?? v.byteStride ?? c * A.BYTES_PER_ELEMENT,
      d = new DataView(u.buffer, u.byteOffset),
      q = a.normalized ? { 5121: 255, 5123: 65535, 5120: 127, 5122: 32767 }[a.componentType] : 1,
      g = { 5121: 'getUint8', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32', 5120: 'getInt8', 5122: 'getInt16' }[
        a.componentType
      ],
      r = new Float64Array(a.count * c);
    for (let k = 0; k < a.count; k++)
      for (let e = 0; e < c; e++) r[k * c + e] = d[g]((a.byteOffset ?? 0) + k * s + e * A.BYTES_PER_ELEMENT, true) / q;
    return r;
  };
  const sai = [];
  for (const nd of J.nodes) {
    if (nd.mesh == null || nd.skin == null) continue;
    const ossos = J.skins[nd.skin].joints.map((j) => J.nodes[j].name);
    for (const p of J.meshes[nd.mesh].primitives)
      sai.push({
        nome: J.materials[p.material].name,
        P: le(p.attributes.POSITION),
        I: le(p.indices),
        J: le(p.attributes.JOINTS_0),
        W: le(p.attributes.WEIGHTS_0),
        ossos,
      });
  }
  return sai;
}
/** pedaços soltos: vértices no mesmo lugar contam como um só */
export function ilhas({ P, I, J, W, ossos }) {
  const n = P.length / 3,
    pai = Int32Array.from({ length: n }, (_, i) => i),
    acha = (a) => {
      while (pai[a] !== a) a = pai[a] = pai[pai[a]];
      return a;
    },
    une = (a, b) => {
      a = acha(a);
      b = acha(b);
      if (a !== b) pai[a] = b;
    },
    M = new Map();
  for (let i = 0; i < n; i++) {
    const k = `${Math.round(P[3 * i] * 5000)},${Math.round(P[3 * i + 1] * 5000)},${Math.round(P[3 * i + 2] * 5000)}`;
    if (M.has(k)) une(i, M.get(k));
    else M.set(k, i);
  }
  for (let i = 0; i < I.length; i += 3) {
    une(I[i], I[i + 1]);
    une(I[i], I[i + 2]);
  }
  const G = new Map();
  for (let i = 0; i < n; i++) {
    const r = acha(i);
    let g = G.get(r);
    if (!g) G.set(r, (g = { v: [], lo: [9, 9, 9], hi: [-9, -9, -9], o: {} }));
    g.v.push(i);
    let m = 0;
    for (let c = 1; c < 4; c++) if (W[4 * i + c] > W[4 * i + m]) m = c;
    const o = ossos[J[4 * i + m]];
    g.o[o] = (g.o[o] ?? 0) + 1;
    for (let c = 0; c < 3; c++) {
      const x = P[3 * i + c];
      if (x < g.lo[c]) g.lo[c] = x;
      if (x > g.hi[c]) g.hi[c] = x;
    }
  }
  for (const g of G.values()) {
    g.osso = Object.entries(g.o).sort((a, b) => b[1] - a[1])[0][0];
    g.c = g.lo.map((x, k) => (x + g.hi[k]) / 2);
    g.t = g.lo.map((x, k) => g.hi[k] - x);
  }
  return [...G.values()];
}
/** a regra de cada pedaço. Corpo em repouso: x para a esquerda dele, y para cima (0 no quadril), z para a frente, em metros */
export function peca(material, g) {
  const { lo, hi, c, t, osso } = g,
    X = Math.abs(c[0]);
  if (/cabeca/.test(material)) {
    if (/lente/.test(material)) return 'oculos';
    if (/ponte|braço/i.test(osso)) return 'visao';
    if (lo[1] < 0.7 && t[1] > 0.2) return 'rosto';
    if (t[0] < 0.05 && X > 0.082 && lo[1] > 0.765 && hi[1] < 0.89 && lo[2] > -0.06 && hi[2] < 0.07) return 'fone';
    if (lo[2] > 0.06 && lo[1] > 0.782 && hi[1] < 0.872 && t[0] > 0.12) return 'oculos';
    if (hi[1] < 0.9 && lo[1] > 0.75 && lo[2] > 0.02 && t[0] > 0.14 && t[1] > 0.1) return 'rosto';
    if (lo[1] > 0.89 && lo[2] > 0.14) return 'visao';
    if (lo[1] < 0.82 && hi[1] < 0.87 && lo[2] > 0.06 && X < 0.07) return 'rosto';
    return 'capacete';
  }
  if (/bracos/.test(material)) return /hand|Thumb|Index|Middle|Ring|Little|HandTwist/i.test(osso) ? 'luva' : 'camisa';
  if (/pernas/.test(material)) {
    if (/foot|toes/i.test(osso) || (/LowerLeg/.test(osso) && hi[1] < -0.7) || lo[1] < -0.9) return 'bota';
    if (/LowerLeg/.test(osso) || t[0] > 0.4) return 'calca';
    return 'coldre';
  }
  if (lo[1] > 0.75 && X > 0.1 && X < 0.15) return 'fone';
  if (/joelho|UpperLeg|LowerLeg/.test(osso)) return 'joelheira';
  if (c[2] < -0.158 && lo[1] > 0.15) return 'mochila';
  if (lo[1] > 0.55 && t[0] > 0.15 && t[0] < 0.27 && X < 0.03) return 'gola';
  if (/hips/i.test(osso) || hi[1] < 0.2) return 'cinto';
  return 'colete';
}
if (process.argv[1]?.endsWith('pecas.mjs')) {
  const J = {},
    B = [];
  let o = 0;
  for (const [v, a] of [
    ['leve', 'jogo/dados/leve/operador.glb'],
    ['alto', 'jogo/dados/operador.glb'],
  ]) {
    J[v] = {};
    for (const p of abre(a)) {
      const n = p.P.length / 3,
        r = new Uint8Array(n),
        L = ilhas(p),
        S = {};
      for (const g of L) {
        const k = PECAS.indexOf(peca(p.nome, g));
        S[PECAS[k]] = (S[PECAS[k]] ?? 0) + 1;
        for (const i of g.v) r[i] = k;
      }
      // corridas: [peça, tamanho em 7 bits por vez]
      const s = [];
      for (let i = 0; i < n;) {
        let k = i;
        while (k < n && r[k] === r[i]) k++;
        let q = k - i;
        s.push(r[i]);
        while (q > 127) {
          s.push((q & 127) | 128);
          q >>= 7;
        }
        s.push(q);
        i = k;
      }
      J[v][p.nome] = [n, o, s.length];
      o += s.length;
      B.push(Buffer.from(s));
      console.log(v, p.nome, n, 'vértices,', L.length, 'pedaços,', s.length, 'bytes', JSON.stringify(S));
    }
  }
  const j = Buffer.from(JSON.stringify({ pecas: PECAS, ...J })),
    c = Buffer.alloc(4);
  c.writeUInt32LE(j.length);
  writeFileSync('jogo/dados/pecas.bin', Buffer.concat([c, j, ...B]));
}
