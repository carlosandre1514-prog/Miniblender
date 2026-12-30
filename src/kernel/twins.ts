import { type Mesh, pickFaces } from './mesh.ts';
import { type UnwrapOpts, type UVInfo, unwrap } from './unwrap.ts';

/** atributos que mudam de um lado para o outro sem mudar o desenho da textura */
const FREE = new Set(['skinJ', 'skinW']);

/**
 * Lados gêmeos: faces da metade z < 0 que são o espelho de uma face da metade z > 0. Devolve, para cada canto de face, o canto de
 * que ele copia a textura (ele mesmo, se não for cópia), ou null se nada casar. Só conta como par o que bate canto por canto, no
 * lugar, no material e nos atributos; e um pedaço solto da malha só entra quando quase todo o lado dele casa, para a abertura não
 * virar retalho.
 */
export function twinCorners(m: Mesh, tol = 2e-5): Int32Array | null {
  const { P, S, C, G, nF, nV } = m,
    N = m.faceNormals(),
    up = new Int32Array(nV),
    root = (i: number) => {
      while (up[i] !== i) i = up[i] = up[up[i]];
      return i;
    };
  for (let i = 0; i < nV; i++) up[i] = i;
  for (let f = 0; f < nF; f++)
    for (let c = S[f] + 1; c < S[f + 1]; c++) {
      const a = root(C[S[f]]),
        b = root(C[c]);
      if (a !== b) up[a] = b;
    }
  const cell = 8 * tol,
    mid = new Float64Array(3 * nF),
    /** −1 esquerda, 1 direita, 0 atravessa o meio */ side = new Int8Array(nF),
    near = new Map<string, number[]>();
  for (let f = 0; f < nF; f++) {
    const n = S[f + 1] - S[f];
    let lo = 1e9,
      hi = -1e9;
    for (let c = S[f]; c < S[f + 1]; c++) {
      const z = P[3 * C[c] + 2];
      for (let k = 0; k < 3; k++) mid[3 * f + k] += P[3 * C[c] + k] / n;
      if (z < lo) lo = z;
      if (z > hi) hi = z;
    }
    if (hi - lo < 2 * tol && Math.abs(hi + lo) < 2 * tol) continue;
    side[f] = lo > -tol ? 1 : hi < tol ? -1 : 0;
    if (side[f] < 1) continue;
    const k = [0, 1, 2].map((q) => Math.round(mid[3 * f + q] / cell)).join(' '),
      L = near.get(k);
    if (L) L.push(f);
    else near.set(k, [f]);
  }
  const attrs = Object.entries(m.attrs)
      .filter(([k]) => !FREE.has(k))
      .map(([, a]) => a),
    same = (a: number, b: number) =>
      attrs.every(({ size, data }) => {
        for (let k = 0; k < size; k++) if (Math.abs(data[a * size + k] - data[b * size + k]) > 2e-3) return false;
        return true;
      }),
    used = new Uint8Array(nF),
    /** face do outro lado e o giro que casa os cantos */ mate = new Int32Array(nF).fill(-1),
    turn = new Int32Array(nF),
    all = new Map<number, number>(),
    got = new Map<number, number>();
  for (let f = 0; f < nF; f++) {
    if (side[f] > -1) continue;
    const n = S[f + 1] - S[f],
      r = root(C[S[f]]),
      cells = [mid[3 * f], mid[3 * f + 1], -mid[3 * f + 2]].map((v) => {
        const q = Math.round(v / cell),
          d = v / cell - q;
        return Math.abs(d) > 0.25 ? [q, q + Math.sign(d)] : [q];
      });
    all.set(r, (all.get(r) ?? 0) + N[4 * f + 3]);
    find: for (const x of cells[0])
      for (const y of cells[1])
        for (const z of cells[2])
          for (const h of near.get(x + ' ' + y + ' ' + z) ?? []) {
            if (used[h] || S[h + 1] - S[h] !== n || G[h] !== G[f]) continue;
            // o espelho anda no sentido contrário: acha o canto que casa com o primeiro e desce
            for (let j = 0; j < n; j++) {
              let fit = true;
              for (let i = 0; i < n && fit; i++) {
                const p = C[S[f] + i],
                  q = C[S[h] + ((j - i + n) % n)];
                fit =
                  Math.abs(P[3 * p] - P[3 * q]) < tol &&
                  Math.abs(P[3 * p + 1] - P[3 * q + 1]) < tol &&
                  Math.abs(P[3 * p + 2] + P[3 * q + 2]) < tol &&
                  same(p, q);
              }
              if (!fit) continue;
              used[h] = 1;
              mate[f] = h;
              turn[f] = j;
              got.set(r, (got.get(r) ?? 0) + N[4 * f + 3]);
              break find;
            }
          }
  }
  const from = new Int32Array(C.length);
  for (let c = 0; c < from.length; c++) from[c] = c;
  let any = false;
  for (let f = 0; f < nF; f++) {
    if (mate[f] < 0) continue;
    const r = root(C[S[f]]);
    if (got.get(r)! < 0.7 * all.get(r)!) continue;
    const n = S[f + 1] - S[f];
    for (let i = 0; i < n; i++) from[S[f] + i] = S[mate[f]] + ((turn[f] - i + n) % n);
    any = true;
  }
  return any ? from : null;
}

/** abre a malha com os lados gêmeos no mesmo lugar da textura: a mesma folha rende mais pontos por milímetro */
export function unwrapTwins(m: Mesh, o: UnwrapOpts = {}): { mesh: Mesh; info: UVInfo } {
  const from = twinCorners(m);
  o = { fit: true, ...o };
  if (!from) return unwrap(m, o);
  const list: number[] = [];
  for (let f = 0; f < m.nF; f++) if (from[m.S[f]] === m.S[f]) list.push(f);
  const { mesh, info } = unwrap(pickFaces(m, list), o),
    uv = new Float32Array(2 * m.C.length);
  let k = 0;
  for (const f of list) for (let c = m.S[f]; c < m.S[f + 1]; c++, k++) uv.set(mesh.uv!.subarray(2 * k, 2 * k + 2), 2 * c);
  for (let c = 0; c < from.length; c++) if (from[c] !== c) uv.copyWithin(2 * c, 2 * from[c], 2 * from[c] + 2);
  return { mesh: m.share({ uv }), info };
}
